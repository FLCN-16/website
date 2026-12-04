import React from "react"

import config from "@payload-config"
import "@payloadcms/next/css"
import { RootLayout } from "@payloadcms/next/layouts"

import { importMap } from "./admin/importMap.js"
import { serverFunction } from "./server-functions"

type Args = {
  children: React.ReactNode
}

export { metadata } from "@payloadcms/next/layouts"

export default function Layout({ children }: Args) {
  return RootLayout({ children, config, importMap, serverFunction })
}
