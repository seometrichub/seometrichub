import Link from "next/link";
export default function Footer() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="text-xl font-black tracking-tight text-[#0F172A]">
              SEOMETRIC
              <span className="text-[#F97316]">HUB</span>
            </div>

            <p className="mt-4 max-w-md text-sm leading-6 text-[#64748B]">
              AI-powered SEO and digital marketing tools helping businesses
              rank higher, reach more customers and grow online.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-bold text-[#0F172A]">Platform</h4>

            <div className="mt-4 space-y-3 text-sm">
              <Link
                href="/#tools"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                SEO Tools
              </Link>

              <Link
                href="/#services"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                Services
              </Link>

              <Link
                href="/#pricing"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                Pricing
              </Link>
            </div>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-bold text-[#0F172A]">Company</h4>

            <div className="mt-4 space-y-3 text-sm">
              <Link
                href="/#about"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                About
              </Link>

              <Link
                href="/#contact"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                Contact
              </Link>

              <Link
                href="/privacy"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                Privacy
              </Link>

              <Link
                href="/terms"
                className="block text-[#64748B] transition hover:text-[#F97316]"
              >
                Terms
              </Link>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-10 border-t border-[#E2E8F0] pt-8 text-sm text-[#94A3B8]">
          {"\u00A9"} 2026 SEOMETRICHUB. All rights reserved.
        </div>
      </div>
    </footer>
  );
}