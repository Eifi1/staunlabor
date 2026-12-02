import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { drawExhibit, readDraw } from "./random-exhibit";

/**
 * `/random`: draws once on arrival and goes on to the exhibit drawn, in place
 * of this address, so the browser's back button skips the draw. Never a page
 * of its own: there is nothing to see here.
 */
export function RandomPage() {
  const [params] = useSearchParams();
  const [entry] = useState(() => drawExhibit(readDraw(params)));
  return <Navigate to={entry.path} replace />;
}
