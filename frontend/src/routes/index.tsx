import { GetAlbums } from "@services/filesprovider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Album } from "../../bindings/trackfm/db/generated";
import Image from "@/components/ui/image";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  return <div className="flex flex-wrap"></div>;
}
