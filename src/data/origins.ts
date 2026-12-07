import { OriginCity, OriginId } from '../types/planner';

export const ORIGIN_CITIES: Record<OriginId, OriginCity> = {
  dhaka: {
    id: 'dhaka',
    name: 'Dhaka',
    banglaName: 'ঢাকা',
  },
  gopalganj: {
    id: 'gopalganj',
    name: 'Gopalganj',
    banglaName: 'গোপালগঞ্জ',
  },
  chattogram: {
    id: 'chattogram',
    name: 'Chattogram',
    banglaName: 'চট্টগ্রাম',
  },
  khulna: {
    id: 'khulna',
    name: 'Khulna',
    banglaName: 'খুলনা',
  },
};

export const ORIGIN_LIST: OriginCity[] = Object.values(ORIGIN_CITIES);
