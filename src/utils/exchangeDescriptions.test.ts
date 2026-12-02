import { buildExchangeDescriptions } from './exchangeDescriptions';

const names = (symbol: string) =>
  ({ '$': 'دولار أمريكي', 'ر.ي': 'ريال يمني' } as { [k: string]: string })[symbol] || symbol;

const base = {
  fromAmount: '100',
  toAmount: '45000',
  fromCurrency: '$',
  toCurrency: 'ر.ي',
  rate: '450',
  currencyName: names,
};

// البيان في الطرف المحول منه: مبلغ العملة الموجهة + اسمها + سعر الصرف
const from = buildExchangeDescriptions(base).fromReference;
if (from !== 'مبتاع بقيمة 45000 ريال يمني تم بصرف 450') {
  throw new Error(`fromReference mismatch: ${from}`);
}

// البيان في الطرف المحول إليه: مبلغ عملة المصدر + اسمها + سعر الصرف
const to = buildExchangeDescriptions(base).toReference;
if (to !== 'وارد شراء بقيمة 100 دولار أمريكي تم بصرف 450') {
  throw new Error(`toReference mismatch: ${to}`);
}

// لا بيان قبل اكتمال القيم
const empty = buildExchangeDescriptions({ ...base, rate: '' });
if (empty.fromReference !== '' || empty.toReference !== '') {
  throw new Error('descriptions must stay empty without a rate');
}

console.log('exchangeDescriptions ok');
