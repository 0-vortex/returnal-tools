const BASE = import.meta.env.BASE_URL
export const LIST_URL = `${BASE}tower-layouts/`
export const mapUrl = (file: string, index: number) => `${LIST_URL}map/#c=${encodeURIComponent(file)}&i=${index}`
