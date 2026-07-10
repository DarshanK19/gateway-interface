import FooterAmount from '../../components/FooterAmount/FooterAmount';

export default function CardFooter({
  formattedAmount,
  mutationPending,
  cardBinMutationPending,
  cardTypeMutationPending,
  handleSubmit,
}) {
  return (
    <div className="main-footer">
      {formattedAmount && <FooterAmount amount={formattedAmount} />}
      <div className="action">
        <button
          id="global-pay-now-btn"
          type="button"
          className="btn btn-fill btn-loading-effect"
          disabled={mutationPending || cardBinMutationPending || cardTypeMutationPending}
          onClick={(event) => handleSubmit(event)}
        >
          {mutationPending || cardBinMutationPending || cardTypeMutationPending ? <span className="btn-loader" /> : 'Pay Now'}
        </button>
      </div>
    </div>
  );
}
