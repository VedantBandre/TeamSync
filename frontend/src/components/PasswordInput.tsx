import { useLanguage } from "../i18n";
import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordInput({
  label,
  ...props
}: ComponentPropsWithoutRef<"input"> & { label?: string }) {
  const { t, language } = useLanguage();
  const [visible, setVisible] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const form = input.current?.form;
    const hide = () => setVisible(false);
    form?.addEventListener("reset", hide);
    form?.addEventListener("submit", hide);
    return () => {
      form?.removeEventListener("reset", hide);
      form?.removeEventListener("submit", hide);
    };
  }, []);

  const field = label ?? t("Password");
  const action = t(visible ? "Hide {label}" : "Show {label}", {
    label: language === "en" ? field.toLowerCase() : field,
  });
  return (
    <div className="password-input">
      <input {...props} ref={input} type={visible ? "text" : "password"} />
      <button
        className="icon-button"
        type="button"
        disabled={props.disabled}
        aria-label={action}
        title={action}
        aria-controls={props.id}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}
