import { MessageSquare, Phone } from "lucide-react";
import Button from "@/components/ui/Button";
import { contactPhone } from "@/constants/site/SiteConfig";

// Call and message buttons pinned to the bottom on phones, so a buyer reading
// a listing doesn't have to scroll back up to reach them.
export default function ThumbRail() {
  return (
    <div className="thumb-rail fixed inset-x-0 bottom-0 z-rail border-t border-surface-line bg-surface lg:hidden">
      <div className="page-shell flex gap-2 py-2">
        <Button
          href={`tel:${contactPhone}`}
          variant="outline"
          size="md"
          className="flex-1"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          Call
        </Button>
        <Button to="/contact" size="md" className="flex-1">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          Get in Touch
        </Button>
      </div>
    </div>
  );
}
