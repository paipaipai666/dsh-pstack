#!/usr/bin/env node
import { readFileSync } from "node:fs";

import { parseCatalogVersion } from "./check-dsh-pins.mjs";

process.stdout.write(`${parseCatalogVersion(readFileSync("pnpm-workspace.yaml", "utf8"))}\n`);
