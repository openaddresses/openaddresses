import fs from 'fs';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const GEOJSON = JSON.parse(fs.readFileSync(new URL('../schema/util/geojson.json', import.meta.url)));

const base = {
    geojson: GEOJSON,
    schema: { }
};

/**
 * @class
 *
 * @param {Boolean} [ajv=false] Optionally return AJV instance instead of compiled schema
 */
export default class OASchema {
    static async compile(ajv) {
        const root = String(new URL('../schema/source_schema_v2.json', import.meta.url));
        if (!ajv) {
            const { default: $RefParser } = await import('@apidevtools/json-schema-ref-parser');
            base.schema['2'] = await $RefParser.dereference(root);
            return base;
        }

        const ajvi = new Ajv({
            allErrors: true,
            // geojson subschemas omit "type"; only silences the warning log, validation is unchanged
            strictTypes: false,
            // shared subschemas become one function each instead of being inlined at every $ref
            inlineRefs: false,
            // skip the extra code-optimisation passes that hold copies of the generated source
            code: { optimize: false }
        });

        addFormats(ajvi);

        // Register each schema file under its URL so Ajv compiles shared $refs once; no ref parser is loaded here
        const dir = new URL('../schema/', import.meta.url);
        for (const file of fs.readdirSync(dir, { recursive: true })) {
            if (!file.endsWith('.json') || file.startsWith('retired')) continue;
            ajvi.addSchema(JSON.parse(fs.readFileSync(new URL(file, dir))), String(new URL(file, dir)));
        }
        return ajvi.getSchema(root);
    }
}
