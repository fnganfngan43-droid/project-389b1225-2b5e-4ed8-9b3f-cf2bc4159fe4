export type ExchangeDescriptionInput = {
  fromAmount: string;
  toAmount: string;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  currencyName: (symbol: string) => string;
};

export type ExchangeDescriptions = {
  fromReference: string;
  toReference: string;
};

/**
 * البيان التلقائي لطرفي عملية صرف العملة.
 * الطرف المحول منه: مبتاع بقيمة المبلغ بالعملة الموجهة + اسمها + سعر الصرف.
 * الطرف المحول إليه: وارد شراء بقيمة المبلغ بعملة المصدر + اسمها + سعر الصرف.
 * يبقى البيان فارغاُ حتى تكتمل القيم اللازمة له.
 */
export function buildExchangeDescriptions(v: ExchangeDescriptionInput): ExchangeDescriptions {
  const out: ExchangeDescriptions = { fromReference: '', toReference: '' };

  if (v.toAmount && v.toCurrency && v.rate) {
    out.fromReference = `مبتاع بقيمة ${v.toAmount} ${v.currencyName(v.toCurrency)} تم بصرف ${v.rate}`;
  }

  if (v.fromAmount && v.fromCurrency && v.rate) {
    out.toReference = `وارد شراء بقيمة ${v.fromAmount} ${v.currencyName(v.fromCurrency)} تم بصرف ${v.rate}`;
  }

  return out;
}
