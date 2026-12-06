import { Transfer as TransferEvent } from "../generated/SaraktTribalStage721/SaraktTribalStage721";
import { PlotNftTransfer } from "../generated/schema";

export function handleTransfer(event: TransferEvent): void {
  const id =
    event.transaction.hash.toHexString() + "-" + event.logIndex.toString();

  const entity = new PlotNftTransfer(id);
  entity.tokenId = event.params.tokenId;
  entity.from = event.params.from;
  entity.to = event.params.to;
  entity.blockNumber = event.block.number;
  entity.blockTimestamp = event.block.timestamp;
  entity.transactionHash = event.transaction.hash;
  entity.save();
}