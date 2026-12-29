import { isExpiredImage, isRecapImageKey } from '../../src/api/constants/recapImage';
import { recapImages } from '../recapImages';

export const config = { schedule: '*/15 * * * *' };

export default async () => {
  const store = recapImages();
  const { blobs } = await store.list();
  const expired = blobs.filter(({ key }) => isRecapImageKey(key) && isExpiredImage(key));
  for (let i = 0; i < expired.length; i += 10) {
    await Promise.all(expired.slice(i, i + 10).map(({ key }) => store.delete(key)));
  }
};
