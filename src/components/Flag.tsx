/** A country flag from public/flags, named after the team id. Decorative: the name sits beside it. */
export default function Flag({
  teamId,
  className = 'h-4 w-6',
}: {
  teamId: string
  className?: string
}) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}flags/${teamId}.svg`}
      alt=""
      className={`${className} shrink-0 rounded-sm border border-white/40 object-cover`}
    />
  )
}
