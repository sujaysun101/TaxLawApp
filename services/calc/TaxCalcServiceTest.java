import java.math.BigDecimal;

public class TaxCalcServiceTest {
    private static void assertEq(Object expected, Object actual, String label) {
        if (!expected.equals(actual)) {
            throw new AssertionError(label + ": expected=" + expected + " actual=" + actual);
        }
    }

    public static void main(String[] args) {
        TaxCalcService svc = new TaxCalcService();

        var zero = svc.computeWageOnlyFederal2024(
            TaxCalcService.FilingStatus.SINGLE, new BigDecimal("14600"), new BigDecimal("500"));
        assertEq(new BigDecimal("0.00"), zero.taxableIncome(), "std deduction zeroes taxable");
        assertEq(new BigDecimal("0.00"), zero.federalTax(), "zero tax");
        assertEq(new BigDecimal("-500.00"), zero.refundOrDue(), "full refund");

        var single50k = svc.computeWageOnlyFederal2024(
            TaxCalcService.FilingStatus.SINGLE, new BigDecimal("50000"), new BigDecimal("4000"));
        // taxable = 35400 -> 11600*0.10 (1160) + 23800*0.12 (2856) = 4016.00
        assertEq(new BigDecimal("35400.00"), single50k.taxableIncome(), "single 50k taxable");
        assertEq(new BigDecimal("4016.00"), single50k.federalTax(), "single 50k tax");
        assertEq(new BigDecimal("16.00"), single50k.refundOrDue(), "single 50k due");

        boolean threw = false;
        try {
            svc.computeWageOnlyFederal2024(
                TaxCalcService.FilingStatus.MARRIED_FILING_JOINTLY, new BigDecimal("-1"), BigDecimal.ZERO);
        } catch (IllegalArgumentException expected) {
            threw = true;
        }
        assertEq(true, threw, "rejects negative wages");

        System.out.println("TaxCalcServiceTest: ALL PASSED");
    }
}
