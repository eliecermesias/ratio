import { CheckIcon } from "@heroicons/react/24/outline";

type CheckControlProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  caption?: string;
  className?: string;
};

export function CheckControl({ label, checked, onChange, caption, className = "" }: CheckControlProps) {
  return (
    <label className={`selection-check-control ${className}`}>
      <input type="checkbox" aria-label={label} checked={checked} onChange={event => onChange(event.target.checked)} />
      <span className="selection-check-mark" aria-hidden="true"><CheckIcon /></span>
      {caption && <span className="selection-check-caption">{caption}</span>}
    </label>
  );
}

type RadioControlProps = {
  label: string;
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
};

export function RadioControl({ label, name, value, checked, onChange }: RadioControlProps) {
  return (
    <label className="selection-radio-control">
      <input type="radio" aria-label={label} name={name} value={value} checked={checked} onChange={onChange} />
      <span className="selection-radio-mark" aria-hidden="true"><CheckIcon /></span>
    </label>
  );
}
