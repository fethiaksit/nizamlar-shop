import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { Modules } from "@medusajs/framework/utils"
import { THREE_D_GALLERY_MODULE } from "../../modules/three-d-gallery"
import type ThreeDGalleryModuleService from "../../modules/three-d-gallery/service"

const reorderGalleryStep = createStep("reorder-gallery", async (input: { ids: string[] }, { container }) => {
  const service = container.resolve<ThreeDGalleryModuleService>(THREE_D_GALLERY_MODULE)
  await Promise.all(input.ids.map((id, sort_order) => service.updateThreeDGalleryDesigns({ id, sort_order })))
  return new StepResponse(input.ids.length)
})

export const reorderGalleryWorkflow = createWorkflow("reorder-gallery", (input: { ids: string[] }) => new WorkflowResponse(reorderGalleryStep(input)))

const deleteGalleryStep = createStep("delete-gallery", async (input: { id: string }, { container }) => {
  const service = container.resolve<ThreeDGalleryModuleService>(THREE_D_GALLERY_MODULE)
  const fileService = container.resolve<any>(Modules.FILE)
  const design = await service.retrieveThreeDGalleryDesign(input.id)
  await service.deleteThreeDGalleryDesigns(input.id)
  await fileService.deleteFiles([design.original_file_id, design.texture_file_id]).catch(() => undefined)
  return new StepResponse(input.id)
})

export const deleteGalleryWorkflow = createWorkflow("delete-gallery", (input: { id: string }) => new WorkflowResponse(deleteGalleryStep(input)))

