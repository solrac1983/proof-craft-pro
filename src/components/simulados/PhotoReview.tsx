import { useEffect, useState } from "react";

interface Props {
  file: File;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

export default function PhotoReview({ file, checked, disabled, onChange }: Props) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const source = URL.createObjectURL(file);
    setUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [file]);

  return (
    <section className="space-y-2 rounded-md border p-3 text-sm">
      <strong>Confira o cartão original</strong>
      <p>A IA pode trocar letras, ignorar marcações duplas ou preencher espaços em branco.</p>
      {url && <img src={url} alt="Cartão enviado para conferência" className="w-full object-contain" />}
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" disabled={disabled} checked={checked}
          onChange={event => onChange(event.target.checked)} />
        Conferi o aluno e todas as respostas com o cartão.
      </label>
    </section>
  );
}
