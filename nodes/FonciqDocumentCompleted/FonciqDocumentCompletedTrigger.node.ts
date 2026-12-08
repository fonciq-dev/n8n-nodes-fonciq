import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { DESCRIPTION } from '../Fonciq/descriptions';
import { fonciqApiRequest } from '../Fonciq/GenericFunctions';

export class FonciqDocumentCompletedTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Fonciq Document Completed Trigger',
		name: 'fonciqDocumentCompletedTrigger',
		icon: { light: 'file:fonciq.png', dark: 'file:fonciq.png' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["jobId"]}}',
		description: `Triggers when a Fonciq job succeeds. ${DESCRIPTION}`,
		defaults: {
			name: 'Fonciq Document Completed Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		polling: true,
		credentials: [
			{
				name: 'fonciqApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Job ID',
				name: 'jobId',
				type: 'string',
				default: '',
				required: true,
				description: 'ID of the job to watch, as returned when an index or document was ordered',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const jobId = (this.getNodeParameter('jobId') as string)?.trim();
		if (!jobId) {
			return null;
		}

		const job = (await fonciqApiRequest.call(
			this,
			'GET',
			`/v1/jobs/${encodeURIComponent(jobId)}`,
		)) as IDataObject;

		const staticData = this.getWorkflowStaticData('node');
		const previousStatus = staticData.lastStatus as string | undefined;
		const status = job.status as string;

		staticData.lastStatus = status;

		if (status !== 'succeeded' || previousStatus === 'succeeded') {
			return null;
		}

		return [[{ json: job }]];
	}
}
