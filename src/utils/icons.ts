import { addCollection } from "@iconify/react";
import subset from "../assets/iconify-subset.json";

/** Registers the bundled Iconify subset so no icon is ever fetched from the network. */
export function registerIcons() {
	for (const collection of subset as unknown as Parameters<typeof addCollection>[0][]) addCollection(collection);
}
