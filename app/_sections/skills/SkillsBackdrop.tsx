import SectionBackdrop from '@/components/site/SectionBackdrop'

/*
  The Skills section's grid. The grid sticks to the top of the screen, so it arrives with the section, holds
  still while the section is pinned and leaves with it.
*/
export default function SkillsBackdrop() {
  return (
    <SectionBackdrop section="skills">
      <div className="skills-grid sticky top-0 h-[100svh] max-h-full" />
    </SectionBackdrop>
  )
}
