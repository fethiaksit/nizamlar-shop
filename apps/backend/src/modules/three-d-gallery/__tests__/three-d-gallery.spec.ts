import path from "node:path"
import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { configureIsolatedDatabase, integrationDatabaseName } from "../../../../integration-tests/helpers/isolated-database"
import { THREE_D_GALLERY_MODULE } from "../index"
import type ThreeDGalleryModuleService from "../service"

configureIsolatedDatabase()
jest.setTimeout(120000)

moduleIntegrationTestRunner<ThreeDGalleryModuleService>({
  moduleName: THREE_D_GALLERY_MODULE,
  dbName: integrationDatabaseName,
  resolve: path.resolve(__dirname, ".."),
  testSuite: ({ service }) => {
    it("persists independently ordered gallery designs", async () => {
      const first = await service.createThreeDGalleryDesigns({
        title: "Front design",
        original_file_id: "private/front.pdf",
        original_file_name: "front.pdf",
        original_mime_type: "application/pdf",
        texture_file_id: "public/front.webp",
        texture_url: "/front.webp",
        preview_image_url: "/front.webp",
        pdf_page: 1,
        pdf_page_count: 2,
        garment_model: "tee",
        garment_color: "#222325",
        print_side: "front",
        print_position_x: 0,
        print_position_y: 0,
        print_scale: 1,
        print_rotation: 0,
        crop_json: { x: 0, y: 0, width: 1, height: 1 },
        sort_order: 2,
        is_published: true,
      })
      const second = await service.createThreeDGalleryDesigns({
        title: "Back design",
        original_file_id: "private/back.png",
        original_file_name: "back.png",
        original_mime_type: "image/png",
        texture_file_id: "public/back.webp",
        texture_url: "/back.webp",
        preview_image_url: "/back.webp",
        pdf_page: 1,
        pdf_page_count: 1,
        garment_model: "tee",
        garment_color: "#222325",
        print_side: "back",
        print_position_x: 0,
        print_position_y: 0,
        print_scale: 1,
        print_rotation: 0,
        crop_json: { x: 0, y: 0, width: 1, height: 1 },
        sort_order: 1,
        is_published: true,
      })
      const rows = await service.listThreeDGalleryDesigns({}, { order: { sort_order: "ASC" } })
      expect(rows.map((row) => row.title)).toEqual([second.title, first.title])
      expect(rows[0].texture_url).not.toBe(rows[1].texture_url)
    })
  },
})
