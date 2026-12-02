import { restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { IconArrowRight, IconPin } from "./ui/Icons";

export function Visit() {
  return (
    <section id="visit" aria-labelledby="visit-title" className="scroll-mt-[var(--nav-h)] border-t border-hairline py-20 md:py-28">
      <div className="container-x grid gap-12 md:grid-cols-[1fr_1fr]">
        <div>
          <h2 id="visit-title" className="display text-h1 text-cream-50">
            {t.visit.title}
          </h2>
          <address className="mt-6 not-italic text-lg text-cream-100">
            {restaurant.address.line1}
            <br />
            {restaurant.address.line2}, {restaurant.address.city}
          </address>
          <a href={restaurant.address.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-ghost mt-6">
            <IconPin width={18} height={18} />
            {t.visit.directions}
            <IconArrowRight width={16} height={16} />
          </a>
        </div>
        <div>
          <h3 className="text-lg font-medium text-cream-50">{t.visit.hours}</h3>
          <table className="mt-4 w-full text-start">
            <tbody>
              {restaurant.hours.map((h) => (
                <tr key={h.days} className="border-t border-hairline">
                  <th scope="row" className="py-3 text-start font-normal text-muted">
                    {h.days}
                  </th>
                  <td className="tabular py-3 text-end text-cream-50">
                    {h.open} to {h.close}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-6 text-sm text-faint">
            {t.checkout.delivery}: {restaurant.fulfilment.deliveryArea.toLowerCase()}, {restaurant.fulfilment.deliveryEta}.
          </p>
        </div>
      </div>
    </section>
  );
}
