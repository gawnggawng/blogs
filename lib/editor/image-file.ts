export function takeImageFile(
  dataTransfer: DataTransfer | null | undefined,
): File | undefined {
  return [...(dataTransfer?.files ?? [])].find((file) =>
    file.type.startsWith("image/"),
  );
}
