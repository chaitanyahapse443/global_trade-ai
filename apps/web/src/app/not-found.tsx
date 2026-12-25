import Link from "next/link";
import { ArrowLeft, Globe2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142942] text-[#38BDF8]">
        <Globe2 className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">
        Workspace unavailable
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#64748B]">
        Overview, Discover, Market Intelligence, RFQs &amp; Quotes, and
        Organization Profile are active. Additional trade modules will be
        enabled in upcoming releases.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Overview
      </Link>
    </div>
  );
}
