import { NumericFormat } from "react-number-format";

// Campo de dinero con separador de miles (1,000) sin mover el cursor al editar.
// `value` y `onChange` usan el número sin comas ("1000.5").
export function MoneyInput({ value, onChange, maxInt, decimals = 2, ...props }) {
  return (
    <NumericFormat
      {...props}
      type="text"
      inputMode={decimals ? "decimal" : "numeric"}
      autoComplete="off"
      value={String(value ?? "")}
      valueIsNumericString
      thousandSeparator=","
      decimalSeparator="."
      decimalScale={decimals}
      allowNegative={false}
      isAllowed={(v) => v.value.split(".")[0].length <= maxInt}
      onValueChange={(v, info) => info.source === "event" && onChange(v.value)}
    />
  );
}
