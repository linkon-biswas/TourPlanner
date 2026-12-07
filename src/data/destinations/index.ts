import { DestinationData, DestinationId } from '../../types/planner';
import { RAJSHAHI_DATA } from './rajshahi';
import { SYLHET_DATA } from './sylhet';
import { COXS_BAZAR_DATA } from './coxs-bazar';
import { BANDARBAN_DATA } from './bandarban';
import { SAJEK_DATA } from './sajek';
import { MORE_DESTINATIONS } from './moreDestinations';

export const DESTINATIONS: Record<DestinationId, DestinationData> = {
  rajshahi: RAJSHAHI_DATA,
  'coxs-bazar': COXS_BAZAR_DATA,
  sylhet: SYLHET_DATA,
  bandarban: BANDARBAN_DATA,
  sajek: SAJEK_DATA,
  ...MORE_DESTINATIONS,
};

export const RECOMMENDED_DESTINATION_IDS: DestinationId[] = [
  'rajshahi',
  'coxs-bazar',
  'sylhet',
  'bandarban',
  'sajek',
];

export const DESTINATION_LIST: DestinationData[] = Object.values(DESTINATIONS);
