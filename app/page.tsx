import { Announcement } from "@/components/announcement";
import { BuiltOn } from "@/components/built-on";
import { DataLayers } from "@/components/data-layers";
import { Engine } from "@/components/engine";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { Receipts } from "@/components/receipts";
import { Footer } from "@/components/closing";
import { WaysToUse } from "@/components/ways";

export default function Landing() {
  return (
    <>
      <Nav />
      <Announcement />
      <main>
        <Hero />
        <BuiltOn />
        <Receipts />
        <WaysToUse />
        <Engine />
        <DataLayers />
      </main>
      <Footer />
    </>
  );
}
