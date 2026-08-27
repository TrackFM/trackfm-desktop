import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Events } from "@wailsio/runtime";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/stores/settings";

export const Route = createFileRoute("/")({
  component: PageComponent,
});

function PageComponent() {
  return null;
}
