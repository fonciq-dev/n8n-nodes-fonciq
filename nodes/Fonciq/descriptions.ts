export const DESCRIPTION =
	'Fonciq connects your automations to the Québec land registry (Registre foncier du Québec) and Québec public land data. Independent service, not affiliated with the Government of Québec or the Registre foncier.';

export const PAID_WALLET =
	'Billed to the Fonciq wallet on fq_live_ keys (fq_test_: trial, no live charge).';

export const PAID_FEE_TEXT =
	'Two separate fees: Fonciq charges $0.99 per document, plus a $1.50 Registre foncier fee when the registry is consulted. These fees are real.';

export const PAID_CONFIRM_LABEL = 'I Confirm the Order and the Fees';

export const PAID_CONFIRM_HELP = `${PAID_FEE_TEXT} Turn this on to send the order. Without confirmation, the order is not sent.`;

export const PAID_CONFIRM_ERROR = 'You must confirm the order and the fees before it can be sent.';

export function isPaidConfirm(value: unknown): boolean {
	return value === true || (typeof value === 'string' && value.trim().toLowerCase() === 'true');
}
