// The save schema that ships with the site: the fields of the save classes, with their types.

import { Editor, type Schema } from './editor'
import data from './schema.json'

export const SCHEMA = data as unknown as Schema
export const editor = new Editor(SCHEMA)
