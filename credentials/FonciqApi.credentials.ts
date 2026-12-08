import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class FonciqApi implements ICredentialType {
	name = 'fonciqApi';

	displayName = 'Fonciq API';

	icon = { light: 'file:fonciq.png', dark: 'file:fonciq.png' } as const;

	documentationUrl = 'https://fonciq.ca/developpeurs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				'An fq_test_ or fq_live_ API key. Create one at https://fonciq.ca/developpeurs. fq_test_ keys are free to try and never place live orders.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
				Accept: 'application/json',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.fonciq.ca',
			url: '/v1/platform/billing',
			method: 'GET',
		},
	};
}
