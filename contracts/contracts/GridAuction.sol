// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract GridAuction {
    struct Auction { address seller; string title; uint256 startPrice; uint256 highestBid; address highestBidder; uint256 endAt; bool settled; }
    Auction[] public auctions;
    mapping(address => uint256[]) private mySales;
    event AuctionCreated(uint256 indexed id, address seller, string title);
    event BidPlaced(uint256 indexed id, address bidder, uint256 amount);
    event Settled(uint256 indexed id, address winner, uint256 amount);
    function create(string calldata title, uint256 startPrice, uint256 duration) external returns (uint256 id) {
        require(duration >= 60 && duration <= 30 days, "Bad duration");
        id = auctions.length;
        auctions.push(Auction(msg.sender, title, startPrice, 0, address(0), block.timestamp + duration, false));
        mySales[msg.sender].push(id);
        emit AuctionCreated(id, msg.sender, title);
    }
    function bid(uint256 id) external payable {
        Auction storage a = auctions[id];
        require(!a.settled && block.timestamp < a.endAt, "Over");
        require(msg.value > a.highestBid && msg.value >= a.startPrice, "Too low");
        if (a.highestBidder != address(0)) payable(a.highestBidder).transfer(a.highestBid);
        a.highestBid = msg.value;
        a.highestBidder = msg.sender;
        emit BidPlaced(id, msg.sender, msg.value);
    }
    function settle(uint256 id) external {
        Auction storage a = auctions[id];
        require(!a.settled && block.timestamp >= a.endAt, "Not ready");
        a.settled = true;
        if (a.highestBidder != address(0)) payable(a.seller).transfer(a.highestBid);
        emit Settled(id, a.highestBidder, a.highestBid);
    }
    function getAuction(uint256 id) external view returns (address seller, string memory title, uint256 startPrice, uint256 highestBid, address highestBidder, uint256 endAt, bool settled) {
        Auction storage a = auctions[id];
        return (a.seller, a.title, a.startPrice, a.highestBid, a.highestBidder, a.endAt, a.settled);
    }
    function totalAuctions() external view returns (uint256) { return auctions.length; }
    function getMySales() external view returns (uint256[] memory) { return mySales[msg.sender]; }
}
