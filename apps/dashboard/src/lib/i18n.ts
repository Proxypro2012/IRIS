/**
 * i18n stub. All dashboard strings route through t() so additional locales
 * can be added by extending MESSAGES without touching components.
 */

const en = {
  // Navigation
  'nav.home': 'Overview',
  'nav.properties': 'Properties',
  'nav.calls': 'Calls',
  'nav.events': 'Events',
  'nav.settings.api': 'API & Usage',
  'nav.settings.webhooks': 'Webhooks',
  'nav.signout': 'Sign out',

  // Auth
  'auth.signin': 'Sign in',
  'auth.signup': 'Create account',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.toSignup': 'Need an account? Sign up',
  'auth.toSignin': 'Already have an account? Sign in',
  'auth.error': 'Authentication failed',

  // Onboarding
  'onboarding.title': 'Welcome to IRIS',
  'onboarding.step1': 'Name your workspace',
  'onboarding.step2': 'Register your first property',
  'onboarding.step3': 'Add a webhook URL',
  'onboarding.workspaceName': 'Workspace name',
  'onboarding.skip': 'Skip for now',
  'onboarding.next': 'Next',
  'onboarding.finish': 'Finish setup',

  // Home
  'home.apiCalls': 'API Calls This Month',
  'home.callMinutes': 'Call Minutes Used',
  'home.activeProperties': 'Active Properties',
  'home.eventsDetected': 'Events Detected (30d)',
  'home.liveEvents': 'Live event feed',
  'home.recentCalls': 'Recent calls',
  'home.eventsByType': 'Events by Type — Last 90 Days',

  // Properties
  'properties.title': 'Properties',
  'properties.add': 'Add Property',
  'properties.import': 'Import CSV',
  'properties.address': 'Address',
  'properties.zip': 'ZIP',
  'properties.risk': 'Risk Score',
  'properties.phone': 'Owner Phone',
  'properties.status': 'Monitoring',
  'properties.active': 'Active',
  'properties.empty': 'No properties registered yet.',
  'properties.detail': 'Property detail',
  'properties.callHistory': 'Call history',

  // Calls
  'calls.title': 'Calls',
  'calls.dispatch': 'Manual dispatch',
  'calls.type': 'Type',
  'calls.status': 'Status',
  'calls.duration': 'Duration',
  'calls.created': 'Created',
  'calls.transcript': 'Transcript',
  'calls.structured': 'Structured output',
  'calls.recording': 'Recording',
  'calls.empty': 'No calls yet.',

  // Events
  'events.title': 'Events',
  'events.map': 'Map view',
  'events.table': 'Table view',
  'events.source': 'Source',
  'events.magnitude': 'Magnitude',
  'events.detected': 'Detected',
  'events.empty': 'No events detected yet.',

  // Settings
  'settings.api.title': 'API Keys & Usage',
  'settings.api.key': 'API key',
  'settings.api.reveal': 'Reveal',
  'settings.api.hide': 'Hide',
  'settings.api.copy': 'Copy',
  'settings.api.rotate': 'Rotate key',
  'settings.api.rotateConfirm':
    'Rotating immediately invalidates the current key. Continue?',
  'settings.api.usage': 'Usage — rolling 30 days',
  'settings.api.plan': 'Plan',
  'settings.api.upgrade': 'Upgrade',
  'settings.webhooks.title': 'Webhooks',
  'settings.webhooks.add': 'Add webhook',
  'settings.webhooks.url': 'Endpoint URL',
  'settings.webhooks.events': 'Events',
  'settings.webhooks.secret': 'Delivery secret (shown once — store it now)',
  'settings.webhooks.lastDelivery': 'Last delivery',
  'settings.webhooks.test': 'Send test',
  'settings.webhooks.empty': 'No webhooks registered.',

  // Generic
  'generic.save': 'Save',
  'generic.cancel': 'Cancel',
  'generic.delete': 'Delete',
  'generic.close': 'Close',
  'generic.loading': 'Loading…',
  'generic.error': 'Something went wrong',
  'generic.never': 'never',
} as const;

export type MessageKey = keyof typeof en;

const MESSAGES: Record<string, Record<MessageKey, string>> = { en };

let locale = 'en';

export function setLocale(next: string): void {
  if (MESSAGES[next]) locale = next;
}

export function t(key: MessageKey): string {
  return MESSAGES[locale]?.[key] ?? en[key] ?? key;
}
