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

export class FonciqNewInscriptionTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Fonciq New Inscription Trigger',
		name: 'fonciqNewInscriptionTrigger',
		icon: { light: 'file:fonciq.png', dark: 'file:fonciq.png' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["lot"]}}',
		description: `Triggers when a new inscription appears on a lot's stored profile. ${DESCRIPTION}`,
		defaults: {
			name: 'Fonciq New Inscription Trigger',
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
				displayName: 'Lot Number',
				name: 'lot',
				type: 'string',
				default: '',
				required: true,
				description: 'Lot number to watch for new inscriptions',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const lot = this.getNodeParameter('lot') as string;
		if (!lot?.trim()) {
			return null;
		}

		const profile = (await fonciqApiRequest.call(
			this,
			'GET',
			`/v1/lots/${encodeURIComponent(lot.trim())}`,
		)) as IDataObject;

		const registre = profile.registre as IDataObject | undefined;
		const current = (registre?.inscriptions as string[]) ?? [];
		const staticData = this.getWorkflowStaticData('node');
		const previous = (staticData.inscriptions as string[]) ?? [];

		if (!staticData.inscriptions) {
			staticData.inscriptions = current;
			return null;
		}

		const added = current.filter((ins) => !previous.includes(ins));
		staticData.inscriptions = current;

		if (!added.length) {
			return null;
		}

		return [
			added.map((inscription) => ({
				json: {
					id: `${lot}-${inscription}`,
					lot,
					inscription,
					inscriptions: current,
					profile,
				},
			})),
		];
	}
}
