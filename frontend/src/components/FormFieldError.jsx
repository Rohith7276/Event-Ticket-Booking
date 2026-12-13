export default function FormFieldError({ id, message }) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      role="alert"
      className="mt-1 text-xs font-medium text-[#C82323] dark:text-[#E03E3E]"
    >
      {message}
    </p>
  );
}
