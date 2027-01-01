import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Pure Java 17 deterministic TY2024 wage-only federal estimate engine for Filex (TaxLawApp).
 * Matches packages/calc-engine: Single ($14,600) and MFJ ($29,200) standard deductions,
 * ordinary brackets only, no SSN fields, no tax-advice or filing claim.
 */
public class TaxCalcService {

    public enum FilingStatus { SINGLE, MARRIED_FILING_JOINTLY }

    public record TaxEstimate(
        FilingStatus status,
        BigDecimal wages,
        BigDecimal standardDeduction,
        BigDecimal taxableIncome,
        BigDecimal federalTax,
        BigDecimal federalWithholding,
        BigDecimal refundOrDue
    ) {}

    public TaxEstimate computeWageOnlyFederal2024(
            FilingStatus status,
            BigDecimal wages,
            BigDecimal federalWithholding) {
        if (status == null) {
            throw new IllegalArgumentException("filing status is required");
        }
        if (wages == null || wages.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("wages must be non-negative");
        }
        if (federalWithholding == null || federalWithholding.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("federalWithholding must be non-negative");
        }

        BigDecimal stdDed = status == FilingStatus.SINGLE
            ? new BigDecimal("14600.00")
            : new BigDecimal("29200.00");
        BigDecimal w = wages.setScale(2, RoundingMode.HALF_UP);
        BigDecimal wh = federalWithholding.setScale(2, RoundingMode.HALF_UP);
        BigDecimal taxable = w.subtract(stdDed).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

        BigDecimal[][] brackets = status == FilingStatus.SINGLE
            ? new BigDecimal[][]{
                {new BigDecimal("11600"), new BigDecimal("0.10")},
                {new BigDecimal("47150"), new BigDecimal("0.12")},
                {new BigDecimal("100525"), new BigDecimal("0.22")},
                {new BigDecimal("191950"), new BigDecimal("0.24")},
                {new BigDecimal("243725"), new BigDecimal("0.32")},
                {new BigDecimal("609350"), new BigDecimal("0.35")},
                {null, new BigDecimal("0.37")},
            }
            : new BigDecimal[][]{
                {new BigDecimal("23200"), new BigDecimal("0.10")},
                {new BigDecimal("94300"), new BigDecimal("0.12")},
                {new BigDecimal("201050"), new BigDecimal("0.22")},
                {new BigDecimal("383900"), new BigDecimal("0.24")},
                {new BigDecimal("487450"), new BigDecimal("0.32")},
                {new BigDecimal("731200"), new BigDecimal("0.35")},
                {null, new BigDecimal("0.37")},
            };

        BigDecimal tax = BigDecimal.ZERO;
        BigDecimal prev = BigDecimal.ZERO;
        for (BigDecimal[] b : brackets) {
            if (taxable.compareTo(prev) <= 0) break;
            BigDecimal cap = b[0];
            BigDecimal slice = cap == null ? taxable.subtract(prev) : taxable.min(cap).subtract(prev);
            tax = tax.add(slice.multiply(b[1]));
            prev = cap == null ? taxable : cap;
        }
        tax = tax.setScale(2, RoundingMode.HALF_UP);
        // Positive = amount due; negative = refund
        BigDecimal net = tax.subtract(wh).setScale(2, RoundingMode.HALF_UP);
        return new TaxEstimate(status, w, stdDed, taxable, tax, wh, net);
    }

    public static void main(String[] args) {
        System.out.println("{\"service\":\"filex-tax-calc\",\"tax_year\":2024,\"status\":\"ready\"}");
    }
}
