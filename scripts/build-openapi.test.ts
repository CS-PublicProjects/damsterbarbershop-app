/** @jest-environment node */
import { mergeOpenApi } from './merge-openapi.cjs';

const op = (operationId: string) => ({ get: { operationId } });

describe('mergeOpenApi', () => {
  it('voegt app-paden toe die de basis niet heeft', () => {
    const base = { openapi: '3.1.0', paths: { '/api/v1/info/tasks': op('tasks') } };
    const overlay = { openapi: '3.1.0', paths: { '/api/v1/app/me': op('me') } };

    const { doc, shadowed } = mergeOpenApi(base, overlay);

    expect(Object.keys(doc.paths ?? {}).sort()).toEqual([
      '/api/v1/app/me',
      '/api/v1/info/tasks',
    ]);
    expect(shadowed).toEqual([]);
  });

  it('laat de basis winnen bij een dubbel pad of schema en meldt dat', () => {
    const base = {
      paths: { '/api/v1/app/me': op('uitBasis') },
      components: { schemas: { Offer: { type: 'string' } } },
    };
    const overlay = {
      paths: { '/api/v1/app/me': op('uitOverlay') },
      components: { schemas: { Offer: { type: 'number' }, Loyalty: { type: 'object' } } },
    };

    const { doc, shadowed } = mergeOpenApi(base, overlay);

    expect(doc.paths?.['/api/v1/app/me']).toEqual(op('uitBasis'));
    expect(doc.components?.schemas).toEqual({
      Offer: { type: 'string' },
      Loyalty: { type: 'object' },
    });
    expect(shadowed).toContain('/api/v1/app/me');
    expect(shadowed).toContain('components.schemas.Offer');
  });

  it('wijzigt de invoer niet', () => {
    const base = { paths: { '/a': op('a') } };
    const overlay = { paths: { '/b': op('b') } };
    mergeOpenApi(base, overlay);
    expect(Object.keys(base.paths)).toEqual(['/a']);
  });
});
