import {
  IMAGE_PLACEMENT_SPECS,
  IMAGE_UPLOAD_RULES,
  LIGHTROOM_EXPORT,
  LIGHTROOM_UPLOAD_TIP,
} from "@/lib/media/image-placement-specs";

/**
 * "Image sizes" on the Media screen: the recommended size for each place the
 * site shows a picture, the upload limits, and Lightroom export settings that
 * produce matching files. Folded by default so it stays out of the way of the
 * library.
 */
export function MediaImageSpecs() {
  return (
    <details className="group rounded-[10px] border border-line bg-paper font-sans">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-[10px] px-[16px] py-[12px] text-[13px] select-none">
        <span>
          <span className="font-bold text-ink">Image sizes</span>
          <span className="text-graphite"> · recommended sizes, upload limits and Lightroom export settings</span>
        </span>
        <span aria-hidden className="text-graphite transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>

      <div className="flex flex-col gap-[14px] border-t border-line px-[16px] py-[14px]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="text-[12px] text-graphite">
                <th className="py-[6px] pr-[12px] font-medium">Where</th>
                <th className="py-[6px] pr-[12px] font-medium">Recommended</th>
                <th className="py-[6px] pr-[12px] font-medium">Ratio</th>
                <th className="py-[6px] font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {IMAGE_PLACEMENT_SPECS.map((spec) => (
                <tr key={spec.place} className="border-t border-line align-top">
                  <td className="py-[8px] pr-[12px] font-medium text-ink">{spec.place}</td>
                  <td className="py-[8px] pr-[12px] whitespace-nowrap text-ink tabular-nums">{spec.size}</td>
                  <td className="py-[8px] pr-[12px] whitespace-nowrap text-graphite">{spec.ratio}</td>
                  <td className="py-[8px] leading-[140%] text-graphite">{spec.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="flex list-disc flex-col gap-[4px] pl-[18px] text-[12px] leading-[145%] text-graphite">
          {IMAGE_UPLOAD_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>

        <div className="flex flex-col gap-[8px] border-t border-line pt-[14px]">
          <p className="text-[13px] font-bold text-ink">Exporting from Lightroom Classic</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
              <tbody>
                {LIGHTROOM_EXPORT.map((row) => (
                  <tr key={`${row.section}-${row.setting}`} className="border-t border-line align-top first:border-t-0">
                    <td className="py-[6px] pr-[12px] whitespace-nowrap text-graphite">{row.section}</td>
                    <td className="py-[6px] pr-[12px] whitespace-nowrap font-medium text-ink">{row.setting}</td>
                    <td className="py-[6px] text-ink">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[12px] leading-[145%] text-graphite">{LIGHTROOM_UPLOAD_TIP}</p>
        </div>
      </div>
    </details>
  );
}
