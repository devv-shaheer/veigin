import { Suspense } from "react";
import GrainOverlay from "@/components/GrainOverlay";
import BackgroundLights from "@/components/BackgroundLights";
import PromoBar, { PromoBarFallback } from "@/components/PromoBar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CartProvider } from "@/components/CartProvider";
import { SwordTransitionProvider } from "@/components/SwordTransition";
import CustomCursor from "@/components/CustomCursor";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <SwordTransitionProvider>
        <CustomCursor />
        <GrainOverlay />
        <BackgroundLights />
        <div className="relative z-10 flex min-h-screen flex-col">
          <Suspense fallback={<PromoBarFallback />}>
            <PromoBar />
          </Suspense>
          <Header />
          <div className="flex-1">{children}</div>
          <Footer />
        </div>
      </SwordTransitionProvider>
    </CartProvider>
  );
}
