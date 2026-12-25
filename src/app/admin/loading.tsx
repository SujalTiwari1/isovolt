import { copy } from "@/lib/copy";

export default function Loading() {
  return <p role="status">{copy.admin.loading}</p>;
}
