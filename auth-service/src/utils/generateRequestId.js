import { randomUUID } from 'crypto';

const generateRequestId = () => {
  return randomUUID();
};

export default generateRequestId;