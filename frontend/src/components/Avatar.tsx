interface AvatarProps {
  name: string;
  photo?: string | null;
  alt?: string;
  className?: string;
}

export function Avatar({ name, photo, alt = "", className = "" }: AvatarProps) {
  const words = name.trim().split(/\s+/);
  const initials =
    words.length > 1
      ? Array.from(words[0])[0] + Array.from(words[words.length - 1])[0]
      : Array.from(words[0]).slice(0, 2).join("");

  return (
    <span className={`avatar ${className}`}>
      {photo ? (
        <img src={photo} alt={alt} />
      ) : (
        <span aria-hidden="true">{initials.toUpperCase()}</span>
      )}
    </span>
  );
}
