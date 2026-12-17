// Pure safety rules for BillCraft cloud compare-and-swap synchronization.
(function(root){
 "use strict";
 function shouldRejectRemoteWrite(remoteStamp,localStamp){
  const remoteTime=Date.parse(remoteStamp||"");
  const localTime=Date.parse(localStamp||"");
  return !Number.isFinite(remoteTime)||!Number.isFinite(localTime)||remoteTime>=localTime;
 }
 function isUniqueViolation(error){return !!error&&error.code==="23505"}
 root.BillCraftSyncSafety=Object.freeze({shouldRejectRemoteWrite,isUniqueViolation});
})(window);
