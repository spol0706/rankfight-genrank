import { CircleAlert } from "lucide-react";
import { Retry } from "./controls";
export function Problem({ error }: { error: string }) {
  return (
    <div className="problem">
      <CircleAlert size={21} />
      <span>{error}</span>
      <Retry />
    </div>
  );
}
