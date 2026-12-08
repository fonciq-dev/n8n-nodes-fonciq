import type {
	IExecuteFunctions,
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	DESCRIPTION,
	PAID_CONFIRM_ERROR,
	PAID_CONFIRM_HELP,
	PAID_CONFIRM_LABEL,
	isPaidConfirm,
} from './descriptions';
import { fonciqApiRequest, newIdempotencyKey } from './GenericFunctions';

function getAdditional(ctx: IExecuteFunctions, itemIndex: number, key: string): string {
	const fields = ctx.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
	const value = fields[key];
	return typeof value === 'string' ? value.trim() : '';
}

export class Fonciq implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Fonciq',
		name: 'fonciq',
		icon: { light: 'file:fonciq.png', dark: 'file:fonciq.png' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: DESCRIPTION,
		defaults: {
			name: 'Fonciq',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'fonciqApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Cadastral Plan', value: 'plan' },
					{ name: 'Deed', value: 'acte' },
					{ name: 'Job / Document', value: 'job' },
					{ name: 'Lot', value: 'lot' },
					{ name: 'Property Index', value: 'index' },
					{ name: 'Watch', value: 'watch' },
				],
				default: 'lot',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: { resource: ['lot'] },
				},
				options: [
					{
						name: 'Look Up',
						value: 'lookup',
						description: 'Resolve a lot by number, address or matricule and read its stored profile',
						action: 'Look up a lot',
					},
				],
				default: 'lookup',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: { resource: ['index'] },
				},
				options: [
					{
						name: 'Get',
						value: 'get',
						description: 'Read job results, document entries or the stored lot profile. Does not order anything from the Registre foncier.',
						action: 'Get property index',
					},
					{
						name: 'Request',
						value: 'request',
						description: 'Queue a property index for a lot. Two separate fees: Fonciq charges $0.99 per document, plus a $1.50 Registre foncier fee when the registry is consulted. These fees are real.',
						action: 'Request a property index',
					},
				],
				default: 'get',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: { resource: ['acte'] },
				},
				options: [
					{
						name: 'Request',
						value: 'request',
						description: 'Retrieve a deed by registration number and land registration division. Two separate fees: Fonciq charges $0.99 per document, plus a $1.50 Registre foncier fee when the registry is consulted. These fees are real.',
						action: 'Request a deed',
					},
				],
				default: 'request',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: { resource: ['plan'] },
				},
				options: [
					{
						name: 'Request',
						value: 'request',
						description: 'Retrieve a cadastral plan for a lot. Two separate fees: Fonciq charges $0.99 per document, plus a $1.50 Registre foncier fee when the registry is consulted. These fees are real.',
						action: 'Request a cadastral plan',
					},
				],
				default: 'request',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: { resource: ['watch'] },
				},
				options: [
					{
						name: 'List',
						value: 'list',
						description: 'List the watches on your account',
						action: 'List watches',
					},
					{
						name: 'Add',
						value: 'add',
						description: 'Create a watch on a lot. Creating a watch is free; later index pulls are billed to the Fonciq wallet on fq_live_ keys.',
						action: 'Add a watch',
					},
				],
				default: 'list',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: { resource: ['job'] },
				},
				options: [
					{
						name: 'Get',
						value: 'getJob',
						description: 'Get the status and results of a job',
						action: 'Get a job',
					},
					{
						name: 'Get Document Entries',
						value: 'getDocumentEntries',
						description: 'Get the index entries of a document',
						action: 'Get document index lines',
					},
				],
				default: 'getJob',
			},
			{
				displayName: 'Look Up By',
				name: 'lookupBy',
				type: 'options',
				required: true,
				options: [
					{ name: 'Lot Number', value: 'lot' },
					{ name: 'Address', value: 'address' },
					{ name: 'Matricule', value: 'matricule' },
				],
				default: 'lot',
				displayOptions: {
					show: { resource: ['lot'], operation: ['lookup'] },
				},
			},
			{
				displayName: 'Lot Number',
				name: 'lot',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['lot'], operation: ['lookup'], lookupBy: ['lot'] },
				},
			},
			{
				displayName: 'Address',
				name: 'address',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['lot'], operation: ['lookup'], lookupBy: ['address'] },
				},
			},
			{
				displayName: 'Matricule',
				name: 'matricule',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['lot'], operation: ['lookup'], lookupBy: ['matricule'] },
				},
			},
			{
				displayName: 'Index Source',
				name: 'indexSource',
				type: 'options',
				required: true,
				options: [
					{ name: 'Job Results', value: 'job' },
					{ name: 'Document Entries', value: 'document' },
					{ name: 'Stored Lot Profile', value: 'lot' },
				],
				default: 'job',
				displayOptions: {
					show: { resource: ['index'], operation: ['get'] },
				},
			},
			{
				displayName: 'Lot Number',
				name: 'lot',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['index'], operation: ['get'], indexSource: ['lot'] },
				},
			},
			{
				displayName: 'Lot Number',
				name: 'lot',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['index', 'plan'], operation: ['request'] },
				},
			},
			{
				displayName: 'Lot Number',
				name: 'lot',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['watch'], operation: ['add'] },
				},
			},
			{
				displayName: 'Job ID',
				name: 'jobId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['index'], operation: ['get'], indexSource: ['job'] },
				},
			},
			{
				displayName: 'Job ID',
				name: 'jobId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['job'], operation: ['getJob'] },
				},
			},
			{
				displayName: 'Document ID',
				name: 'documentId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['index'], operation: ['get'], indexSource: ['document'] },
				},
			},
			{
				displayName: 'Document ID',
				name: 'documentId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['job'], operation: ['getDocumentEntries'] },
				},
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['watch'], operation: ['add'] },
				},
			},
			{
				displayName: 'Cadence',
				name: 'cadence',
				type: 'options',
				required: true,
				options: [
					{ name: 'Weekly', value: 'weekly' },
					{ name: 'Daily', value: 'daily' },
				],
				default: 'weekly',
				displayOptions: {
					show: { resource: ['watch'], operation: ['add'] },
				},
			},
			{
				displayName: 'Registration Number',
				name: 'registrationNumber',
				description: 'Registration number of the deed',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['acte'], operation: ['request'] },
				},
			},
			{
				displayName: 'Land Registration Division',
				name: 'circonscription',
				description: 'Land registration division of the deed',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: { resource: ['acte'], operation: ['request'] },
				},
			},
			{
				displayName: PAID_CONFIRM_LABEL,
				name: 'confirm',
				type: 'boolean',
				required: true,
				default: false,
				description: PAID_CONFIRM_HELP,
				displayOptions: {
					show: { operation: ['request'] },
				},
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: { resource: ['watch', 'index', 'acte'], operation: ['add', 'request'] },
				},
				options: [
					{
						displayName: 'Registre Account ID',
						name: 'rfAccountId',
						type: 'string',
						default: '',
						description: 'Your own Registre foncier account to use for this request',
					},
				],
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: { resource: ['plan'], operation: ['request'] },
				},
				options: [
					{
						displayName: 'Cadastre',
						name: 'cadastre',
						type: 'string',
						default: '',
					},
					{
						displayName: 'Registre Account ID',
						name: 'rfAccountId',
						type: 'string',
						default: '',
						description: 'Your own Registre foncier account to use for this request',
					},
				],
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: { resource: ['watch'], operation: ['list'] },
				},
				options: [
					{
						displayName: 'Filter by Lot',
						name: 'filterLot',
						type: 'string',
						default: '',
						description: 'Only return watches for this lot',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const resource = this.getNodeParameter('resource', itemIndex) as string;
				const operation = this.getNodeParameter('operation', itemIndex) as string;
				let responseData: unknown;

				if (resource === 'lot' && operation === 'lookup') {
					const lookupBy = this.getNodeParameter('lookupBy', itemIndex, 'lot') as string;
					const lot =
						lookupBy === 'lot' ? (this.getNodeParameter('lot', itemIndex, '') as string) : '';
					const address =
						lookupBy === 'address' ? (this.getNodeParameter('address', itemIndex, '') as string) : '';
					const matricule =
						lookupBy === 'matricule'
							? (this.getNodeParameter('matricule', itemIndex, '') as string)
							: '';
					if (lot) {
						responseData = await fonciqApiRequest.call(
							this,
							'GET',
							`/v1/lots/${encodeURIComponent(lot)}`,
						);
					} else if (address || matricule) {
						const resolved = (await fonciqApiRequest.call(this, 'GET', '/v1/lots/resolve', undefined, {
							address: address || undefined,
							matricule: matricule || undefined,
						})) as { lots?: IDataObject[] };
						responseData = resolved.lots ?? [];
					} else {
						throw new NodeOperationError(this.getNode(), 'Provide lot, address, or matricule.', {
							itemIndex,
						});
					}
				} else if (resource === 'index' && operation === 'get') {
					const source = this.getNodeParameter('indexSource', itemIndex) as string;
					const jobId = this.getNodeParameter('jobId', itemIndex, '') as string;
					const documentId = this.getNodeParameter('documentId', itemIndex, '') as string;
					const lot = this.getNodeParameter('lot', itemIndex, '') as string;
					if (source === 'job') {
						if (!jobId) throw new NodeOperationError(this.getNode(), 'Job ID is required.', { itemIndex });
						responseData = await fonciqApiRequest.call(
							this,
							'GET',
							`/v1/jobs/${encodeURIComponent(jobId)}/results`,
						);
					} else if (source === 'document') {
						if (!documentId) {
							throw new NodeOperationError(this.getNode(), 'Document ID is required.', { itemIndex });
						}
						responseData = await fonciqApiRequest.call(
							this,
							'GET',
							`/v1/documents/${encodeURIComponent(documentId)}/entries`,
						);
					} else {
						if (!lot) throw new NodeOperationError(this.getNode(), 'Lot number is required.', { itemIndex });
						responseData = await fonciqApiRequest.call(
							this,
							'GET',
							`/v1/lots/${encodeURIComponent(lot)}`,
						);
					}
				} else if (resource === 'watch' && operation === 'list') {
					const filterLot = getAdditional(this, itemIndex, 'filterLot');
					const body = (await fonciqApiRequest.call(this, 'GET', '/v1/watches')) as {
						watches?: Record<string, unknown>[];
					};
					let watches = body.watches ?? [];
					if (filterLot) watches = watches.filter((w) => w.lot === filterLot);
					responseData = watches;
				} else if (resource === 'watch' && operation === 'add') {
					const lot = this.getNodeParameter('lot', itemIndex, '') as string;
					const webhookUrl = this.getNodeParameter('webhookUrl', itemIndex, '') as string;
					const cadence = this.getNodeParameter('cadence', itemIndex, 'weekly') as string;
					const rfAccountId = getAdditional(this, itemIndex, 'rfAccountId');
					if (!lot || !webhookUrl) {
						throw new NodeOperationError(this.getNode(), 'Lot and webhook URL are required.', {
							itemIndex,
						});
					}
					const payload: Record<string, string> = { lot, url: webhookUrl, cadence };
					if (rfAccountId) payload.rf_account_id = rfAccountId;
					responseData = await fonciqApiRequest.call(this, 'POST', '/v1/watches', payload, undefined, {
						'Content-Type': 'application/json',
						'Idempotency-Key': newIdempotencyKey(),
					});
				} else if (resource === 'job' && operation === 'getJob') {
					const jobId = this.getNodeParameter('jobId', itemIndex, '') as string;
					if (!jobId) throw new NodeOperationError(this.getNode(), 'Job ID is required.', { itemIndex });
					responseData = await fonciqApiRequest.call(
						this,
						'GET',
						`/v1/jobs/${encodeURIComponent(jobId)}`,
					);
				} else if (resource === 'job' && operation === 'getDocumentEntries') {
					const documentId = this.getNodeParameter('documentId', itemIndex, '') as string;
					if (!documentId) {
						throw new NodeOperationError(this.getNode(), 'Document ID is required.', { itemIndex });
					}
					responseData = await fonciqApiRequest.call(
						this,
						'GET',
						`/v1/documents/${encodeURIComponent(documentId)}/entries`,
					);
				} else if (resource === 'index' && operation === 'request') {
					if (!isPaidConfirm(this.getNodeParameter('confirm', itemIndex, false))) {
						throw new NodeOperationError(this.getNode(), PAID_CONFIRM_ERROR, { itemIndex });
					}
					const lot = this.getNodeParameter('lot', itemIndex, '') as string;
					const rfAccountId = getAdditional(this, itemIndex, 'rfAccountId');
					if (!lot) throw new NodeOperationError(this.getNode(), 'Lot number is required.', { itemIndex });
					const payload: Record<string, unknown> = { lot, documents: ['index'] };
					if (rfAccountId) payload.rf_account_id = rfAccountId;
					responseData = await fonciqApiRequest.call(this, 'POST', '/v1/registre/requests', payload, undefined, {
						'Content-Type': 'application/json',
						'Idempotency-Key': newIdempotencyKey(),
					});
				} else if (resource === 'acte' && operation === 'request') {
					if (!isPaidConfirm(this.getNodeParameter('confirm', itemIndex, false))) {
						throw new NodeOperationError(this.getNode(), PAID_CONFIRM_ERROR, { itemIndex });
					}
					const registrationNumber = this.getNodeParameter('registrationNumber', itemIndex, '') as string;
					const circonscription = this.getNodeParameter('circonscription', itemIndex, '') as string;
					const rfAccountId = getAdditional(this, itemIndex, 'rfAccountId');
					if (!registrationNumber || !circonscription) {
						throw new NodeOperationError(
							this.getNode(),
							'registration_number and circonscription are required.',
							{ itemIndex },
						);
					}
					const payload: Record<string, unknown> = {
						registration_number: registrationNumber,
						circonscription,
					};
					if (rfAccountId) payload.rf_account_id = rfAccountId;
					responseData = await fonciqApiRequest.call(this, 'POST', '/v1/actes', payload, undefined, {
						'Content-Type': 'application/json',
						'Idempotency-Key': newIdempotencyKey(),
					});
				} else if (resource === 'plan' && operation === 'request') {
					if (!isPaidConfirm(this.getNodeParameter('confirm', itemIndex, false))) {
						throw new NodeOperationError(this.getNode(), PAID_CONFIRM_ERROR, { itemIndex });
					}
					const lot = this.getNodeParameter('lot', itemIndex, '') as string;
					const cadastre = getAdditional(this, itemIndex, 'cadastre');
					const rfAccountId = getAdditional(this, itemIndex, 'rfAccountId');
					if (!lot) throw new NodeOperationError(this.getNode(), 'Lot number is required.', { itemIndex });
					const payload: Record<string, unknown> = { lot };
					if (cadastre) payload.cadastre = cadastre;
					if (rfAccountId) payload.rf_account_id = rfAccountId;
					responseData = await fonciqApiRequest.call(this, 'POST', '/v1/plans', payload, undefined, {
						'Content-Type': 'application/json',
						'Idempotency-Key': newIdempotencyKey(),
					});
				} else {
					throw new NodeOperationError(this.getNode(), `Unknown operation ${resource}/${operation}`, {
						itemIndex,
					});
				}

				const normalized: INodeExecutionData[] = Array.isArray(responseData)
					? responseData.map((entry) => ({
							json: entry as IDataObject,
							pairedItem: { item: itemIndex },
						}))
					: [{ json: responseData as IDataObject, pairedItem: { item: itemIndex } }];

				returnData.push(...normalized);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: String(error) },
						pairedItem: { item: itemIndex },
					});
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
			}
		}

		return [returnData];
	}
}
