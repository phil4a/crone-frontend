import { NextRequest, NextResponse } from 'next/server';

import { getContactForm7FeedbackEndpoint } from '@/config/api.config';
import { loadFeedbackDocumentVersions } from '@/lib/feedback-document-versions';

import {
	type Cf7FeedbackResponse,
	type ContactFormSubmitErrorResponse,
	type ContactFormSubmitRequest,
	type ContactFormSubmitResponse,
	type FeedbackFormValues,
	type FeedbackDocumentVersions,
	type SmartCaptchaValidateResponse
} from '@/types/feedback.types';

const USER_AGENT =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

// Логи диагностики капчи. Персональные данные из формы (имя, телефон, email, сообщение)
// сюда не попадают, токен и ключи пишутся только по префиксу и длине.
function logContact(level: 'info' | 'error', event: string, payload: Record<string, unknown>) {
	const line = `[contact] ${event} ${JSON.stringify(payload)}`;
	if (level === 'error') {
		console.error(line);
		return;
	}
	console.info(line);
}

function getCf7UnitTagMap(): Record<number, string> {
	const raw = process.env.CONTACT_FORM_7_UNIT_TAGS?.trim();
	if (!raw) {
		return {};
	}

	try {
		const parsed = JSON.parse(raw) as Record<string, unknown>;
		const result: Record<number, string> = {};
		for (const [key, value] of Object.entries(parsed)) {
			const id = Number(key);
			if (!Number.isFinite(id) || id <= 0) {
				continue;
			}
			if (typeof value === 'string' && value.trim()) {
				result[id] = value.trim();
			}
		}
		return result;
	} catch {
		return {};
	}
}

function getCf7UnitTag(formId: number): string {
	const env = process.env as Record<string, string | undefined>;
	const directKey = `CONTACT_FORM_7_UNIT_TAG_${formId}`;
	const direct = env[directKey]?.trim();
	if (direct) {
		return direct;
	}

	const mapped = getCf7UnitTagMap()[formId];
	if (mapped) {
		return mapped;
	}

	throw new Error('CF7_UNIT_TAG_REQUIRED');
}

function getCf7HiddenFields(formId: number): Record<string, string> {
	const unitTag = getCf7UnitTag(formId);
	const version = process.env.CONTACT_FORM_7_VERSION?.trim() || '5.9.8';
	const locale = process.env.CONTACT_FORM_7_LOCALE?.trim() || 'ru_RU';
	const containerPost = process.env.CONTACT_FORM_7_CONTAINER_POST?.trim() || '0';

	return {
		_wpcf7: String(formId),
		_wpcf7_version: version,
		_wpcf7_locale: locale,
		_wpcf7_unit_tag: unitTag,
		_wpcf7_container_post: containerPost,
		_wpcf7_posted_data_hash: '',
		_wpcf7_recaptcha_response: ''
	};
}

function getClientIp(request: NextRequest): string | null {
	const forwarded = request.headers.get('x-forwarded-for');
	if (forwarded) {
		const first = forwarded.split(',')[0]?.trim();
		if (first) {
			return first;
		}
	}
	const realIp = request.headers.get('x-real-ip');
	return realIp?.trim() || null;
}

function buildCf7Payload(
	data: FeedbackFormValues,
	formId: number,
	versions: FeedbackDocumentVersions,
	confirmedAt: string
): FormData {
	const formData = new FormData();
	const hiddenFields = getCf7HiddenFields(formId);
	for (const [key, value] of Object.entries(hiddenFields)) {
		formData.set(key, value);
	}

	const name = data.name?.trim() ?? '';
	const phone = data.phone?.trim() ?? '';
	const email = data.email?.trim() ?? '';
	const message = data.message?.trim() ?? '';
	const pageUrl = data.pageUrl?.trim() ?? '';
	const pageTitle = data.pageTitle?.trim() ?? '';

	const mappings: Array<[string, string]> = [
		['your-name', name],
		['your-phone', phone],
		['your-email', email],
		['your-text', message],
		['your-page-url', pageUrl],
		['your-page-title', pageTitle],
		['personal-data-consent', 'yes'],
		['user-agreement-accepted', 'yes'],
		['confirmation-date-utc', confirmedAt],
		['personal-data-consent-version', versions.personalDataConsent],
		['user-agreement-version', versions.userAgreement]
	];

	for (const [key, value] of mappings) {
		formData.set(key, value);
	}

	return formData;
}

const DOCUMENTS_UNAVAILABLE = 'Документы формы временно недоступны. Попробуйте позже.';

export async function GET() {
	try {
		return NextResponse.json(await loadFeedbackDocumentVersions(), {
			headers: { 'Cache-Control': 'no-store' }
		});
	} catch {
		return NextResponse.json({ message: DOCUMENTS_UNAVAILABLE }, { status: 503 });
	}
}

export async function POST(request: NextRequest) {
	const confirmedAt = new Date().toISOString();
	let body: Partial<ContactFormSubmitRequest> | null = null;

	try {
		body = (await request.json()) as Partial<ContactFormSubmitRequest>;
	} catch {
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Некорректное тело запроса' },
			{ status: 400 }
		);
	}

	if (body?.personalDataConsent !== true || body.userAgreementAccepted !== true) {
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Подтвердите согласие на обработку данных и примите пользовательское соглашение' },
			{ status: 400 }
		);
	}

	const name = body?.name?.trim();
	const phone = body?.phone?.trim();
	const captchaToken = body?.captchaToken?.trim();

	if (!name || !phone) {
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Заполните имя и телефон' },
			{ status: 400 }
		);
	}

	if (!captchaToken) {
		logContact('error', 'token_missing', {});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Подтвердите, что вы не робот' },
			{ status: 400 }
		);
	}

	const secret = process.env.YANDEX_SMARTCAPTCHA_SERVER_KEY?.trim();
	if (!secret) {
		logContact('error', 'server_key_missing', {
			rawIsSet: Boolean(process.env.YANDEX_SMARTCAPTCHA_SERVER_KEY)
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не настроен ключ SmartCaptcha на сервере' },
			{ status: 500 }
		);
	}

	const ip = getClientIp(request);
	// Аварийный переключатель: Yandex сверяет переданный ip с тем, что решал капчу,
	// и за обратным прокси адрес может не совпасть. Позволяет проверить это без пересборки.
	const skipIp = process.env.YANDEX_SMARTCAPTCHA_SKIP_IP === '1';
	const validateBody = new URLSearchParams();
	validateBody.set('secret', secret);
	validateBody.set('token', captchaToken);
	if (ip && !skipIp) {
		validateBody.set('ip', ip);
	}

	const captchaMeta = {
		ip,
		skipIp,
		forwardedFor: request.headers.get('x-forwarded-for'),
		realIp: request.headers.get('x-real-ip'),
		host: request.headers.get('host'),
		origin: request.headers.get('origin'),
		tokenPrefix: captchaToken.slice(0, 8),
		tokenLength: captchaToken.length,
		// Длина ловит невидимый \n или пробел, пришедший из secrets окружения.
		secretPrefix: secret.slice(0, 5),
		secretLength: secret.length
	};

	let captchaResponse: Response;
	try {
		captchaResponse = await fetch('https://smartcaptcha.cloud.yandex.ru/validate', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
			},
			body: validateBody.toString(),
			cache: 'no-store'
		});
	} catch (error) {
		logContact('error', 'validate_unreachable', {
			...captchaMeta,
			error: error instanceof Error ? error.message : String(error)
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не удалось пройти проверку капчи' },
			{ status: 502 }
		);
	}

	const captchaRaw = await captchaResponse.text();
	let captchaJson: SmartCaptchaValidateResponse | null = null;
	try {
		captchaJson = JSON.parse(captchaRaw) as SmartCaptchaValidateResponse;
	} catch {
		captchaJson = null;
	}

	if (!captchaResponse.ok || !captchaJson || captchaJson.status !== 'ok') {
		logContact('error', 'validate_rejected', {
			...captchaMeta,
			httpStatus: captchaResponse.status,
			yandexResponse: captchaRaw.slice(0, 500)
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не удалось пройти проверку капчи' },
			{ status: 400 }
		);
	}

	logContact('info', 'validate_ok', { ip, skipIp });

	const rawFormId = body?.formId;
	const parsedFormId =
		typeof rawFormId === 'number'
			? rawFormId
			: typeof rawFormId === 'string'
				? Number(rawFormId)
				: null;

	if (!Number.isFinite(parsedFormId) || !parsedFormId || parsedFormId <= 0) {
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не задан ID формы' },
			{ status: 400 }
		);
	}
	const formId = parsedFormId as number;

	let versions: FeedbackDocumentVersions;
	try {
		versions = await loadFeedbackDocumentVersions();
	} catch {
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: DOCUMENTS_UNAVAILABLE },
			{ status: 503 }
		);
	}

	if (
		body.documentVersions?.personalDataConsent !== versions.personalDataConsent ||
		body.documentVersions?.userAgreement !== versions.userAgreement
	) {
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Документы обновились. Ознакомьтесь с ними и подтвердите выбор снова.' },
			{ status: 409 }
		);
	}

	const cf7Endpoint = getContactForm7FeedbackEndpoint(formId);
	const wpOrigin = new URL(cf7Endpoint).origin;
	const cookieHeader = 'beget=begetok';
	let formData: FormData;
	try {
		formData = buildCf7Payload(
			{
				name,
				phone,
				email: body?.email,
				message: body?.message,
				pageUrl: body?.pageUrl,
				pageTitle: body?.pageTitle
			},
			formId,
			versions,
			confirmedAt
		);
	} catch (error) {
		const message =
			error instanceof Error && error.message === 'CF7_UNIT_TAG_REQUIRED'
				? `Не задан unit tag для формы ${formId}`
				: 'Не удалось подготовить данные для отправки формы';

		logContact('error', 'cf7_payload_failed', { formId, endpoint: cf7Endpoint, message });
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message },
			{ status: 500 }
		);
	}

	// Endpoint собирается из NEXT_PUBLIC_API_URL, а она вшивается в бандл на этапе сборки,
	// поэтому пишем его в лог: в образе он может отличаться от env приложения.
	const cf7Meta = {
		formId,
		endpoint: cf7Endpoint,
		unitTag: formData.get('_wpcf7_unit_tag')
	};

	let cf7Response: Response;
	try {
		cf7Response = await fetch(cf7Endpoint, {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				Cookie: cookieHeader,
				Origin: wpOrigin,
				Referer: `${wpOrigin}/contacts/`,
				'User-Agent': USER_AGENT
			},
			body: formData,
			cache: 'no-store',
			redirect: 'manual'
		});
	} catch (error) {
		logContact('error', 'cf7_unreachable', {
			...cf7Meta,
			error: error instanceof Error ? error.message : String(error)
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не удалось отправить форму' },
			{ status: 502 }
		);
	}

	// CF7 отвечает HTTP 400 и на validation_failed, поэтому сначала разбираем тело,
	// а уже потом смотрим на код ответа — иначе теряется причина отказа.
	if (cf7Response.status >= 300 && cf7Response.status < 400) {
		logContact('error', 'cf7_redirect', {
			...cf7Meta,
			httpStatus: cf7Response.status,
			location: cf7Response.headers.get('location')
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не удалось отправить форму' },
			{ status: 502 }
		);
	}

	const cf7Raw = await cf7Response.text();
	let cf7Json: Cf7FeedbackResponse | null = null;
	try {
		cf7Json = JSON.parse(cf7Raw) as Cf7FeedbackResponse;
	} catch {
		cf7Json = null;
	}

	if (!cf7Json || typeof cf7Json.status !== 'string') {
		logContact('error', 'cf7_bad_response', {
			...cf7Meta,
			httpStatus: cf7Response.status,
			contentType: cf7Response.headers.get('content-type'),
			body: cf7Raw.slice(0, 500)
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: 'Не удалось отправить форму' },
			{ status: 502 }
		);
	}

	if (cf7Json.status !== 'mail_sent') {
		logContact('error', 'cf7_rejected', {
			...cf7Meta,
			httpStatus: cf7Response.status,
			status: cf7Json.status,
			cf7Message: cf7Json.message,
			invalidFields: cf7Json.invalid_fields?.map(field => field.field)
		});
		return NextResponse.json<ContactFormSubmitErrorResponse>(
			{ ok: false, message: cf7Json.message || 'Форма заполнена некорректно', cf7: cf7Json },
			{ status: 400 }
		);
	}

	return NextResponse.json<ContactFormSubmitResponse>({ ok: true, cf7: cf7Json });
}
