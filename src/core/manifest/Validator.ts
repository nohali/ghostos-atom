import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import atomSchema from '../../schemas/atom.schema.json';
import appSchema from '../../schemas/app.schema.json';

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const validateAtom = ajv.compile(atomSchema);
const validateApp = ajv.compile(appSchema);

export class ManifestValidator {
  public static validate(manifest: any): { valid: boolean; errors?: string[] } {
    if (!manifest || typeof manifest !== 'object') {
      return { valid: false, errors: ['Manifest must be an object'] };
    }

    const isApp = manifest.category === 'app';
    const validate = isApp ? validateApp : validateAtom;
    
    const valid = validate(manifest);
    
    if (!valid) {
      return {
        valid: false,
        errors: validate.errors?.map(err => `${err.instancePath} ${err.message}`) || ['Unknown validation error']
      };
    }

    return { valid: true };
  }
}
