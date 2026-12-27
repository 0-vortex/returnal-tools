const BASE = import.meta.env.BASE_URL
export const LIST_URL = `${BASE}story-layouts/`
export const mapUrl = (slug: string, seed: number) => `${LIST_URL}map/#b=${slug}&s=${seed}`
