import { Module } from "@medusajs/framework/utils"
import ThreeDGalleryModuleService from "./service"

export const THREE_D_GALLERY_MODULE = "three_d_gallery"

export default Module(THREE_D_GALLERY_MODULE, {
  service: ThreeDGalleryModuleService,
})
