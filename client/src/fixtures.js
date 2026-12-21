import ordersV1 from '../../examples/orders-v1.json';
import ordersCompatible from '../../examples/orders-compatible.json';
import ordersBreaking from '../../examples/orders-breaking.json';
import consumers from '../../examples/consumers.json';

export const sampleApiName = 'Orders API';

export const sampleVersions = [
  { file: 'orders-v1.json', spec: ordersV1 },
  { file: 'orders-compatible.json', spec: ordersCompatible },
  { file: 'orders-breaking.json', spec: ordersBreaking },
];

export const sampleConsumers = consumers;
