// Values shared by the collections, the API routes (later modules) and the tests.
export const SAMPLE_CAP = 5 // client decision 4: at most 5 samples per box
export const LOT_STATUSES = ['available', 'reserved', 'sold'] as const
export const PROCESSES = ['Natural', 'Washed', 'Honey', 'Experimental'] as const
export const SIGN_OFF = ['draft', 'pending', 'approved'] as const
export const LEGAL_REVIEW = ['not-needed', 'pending', 'cleared'] as const
export const REQUEST_STATUSES = ['pending', 'approved', 'declined', 'completed'] as const
export const QUOTE_TYPES = ['bag', 'ecotact', 'trace-iq-unit', 'milling', 'storage', 'qc', 'ppwr-docs'] as const
export const FLAVOUR_AXES = ['acidity', 'sweetness', 'body', 'florals', 'fruit', 'finish'] as const
export const LOCALES = ['en', 'am', 'om'] as const
export const PRODUCER_SET_PRICE = 'Set by producer · price on request'
