import { z } from '@geo-assets/shared';

export const IdParamsSchema = z.object({ id: z.uuid() });
