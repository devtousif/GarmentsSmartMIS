using GarmentsSmartMIS.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GarmentsSmartMIS.Api.Data;

/// <summary>Maps onto the tables created by 01_Live_SmartMIS_1000_Seed.sql (no migrations needed).</summary>
public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<ProductionBlock> ProductionBlocks => Set<ProductionBlock>();
    public DbSet<WorkCenter> WorkCenters => Set<WorkCenter>();
    public DbSet<WifiRouter> WifiRouters => Set<WifiRouter>();
    public DbSet<ProductionLine> ProductionLines => Set<ProductionLine>();
    public DbSet<FloorDevice> FloorDevices => Set<FloorDevice>();
    public DbSet<WorkCenterLiveLog> WorkCenterLiveLogs => Set<WorkCenterLiveLog>();
    public DbSet<TeamAgenda> TeamAgendas => Set<TeamAgenda>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Employee>(e =>
        {
            e.ToTable("Employees");
            e.HasKey(x => x.EmployeeId);
            e.Property(x => x.EmployeeId).HasColumnType("varchar(10)").ValueGeneratedNever();
            e.Property(x => x.FullName).HasMaxLength(100);
            e.Property(x => x.Department).HasMaxLength(40);
            e.Property(x => x.Designation).HasMaxLength(60);
            e.Property(x => x.AssignedBlock).HasColumnType("varchar(10)");
            e.Property(x => x.PhoneNumber).HasColumnType("varchar(20)");
        });

        b.Entity<AppUser>(e =>
        {
            e.ToTable("Users");
            e.HasKey(x => x.UserId);
            e.Property(x => x.EmployeeId).HasColumnType("varchar(10)");
            e.Property(x => x.Email).HasMaxLength(150);
            e.Property(x => x.PasswordHash).HasMaxLength(200);
            e.Property(x => x.Role).HasColumnType("varchar(20)");
            e.HasIndex(x => x.Email).IsUnique();
            e.HasOne(x => x.Employee).WithOne().HasForeignKey<AppUser>(x => x.EmployeeId);
        });

        b.Entity<ProductionBlock>(e =>
        {
            e.ToTable("ProductionBlocks");
            e.HasKey(x => x.BlockId);
            e.Property(x => x.BlockId).ValueGeneratedNever();
            e.Property(x => x.BlockCode).HasColumnType("varchar(10)");
            e.Property(x => x.NameBn).HasMaxLength(60);
        });

        b.Entity<WorkCenter>(e =>
        {
            e.ToTable("WorkCenters");
            e.HasKey(x => x.WorkCenterId);
            e.Property(x => x.WorkCenterId).ValueGeneratedNever();
            e.Property(x => x.Code).HasColumnType("varchar(10)");
            e.Property(x => x.Name).HasMaxLength(50);
            e.Property(x => x.NameBn).HasMaxLength(50);
            e.Property(x => x.Category).HasColumnType("varchar(12)");
        });

        b.Entity<WifiRouter>(e =>
        {
            e.ToTable("WifiRouters");
            e.HasKey(x => x.RouterId);
            e.Property(x => x.RouterName).HasColumnType("varchar(20)");
            e.Property(x => x.LocationNote).HasMaxLength(80);
            e.Property(x => x.FrequencyBand).HasColumnType("varchar(10)");
            e.Property(x => x.StabilityPct).HasPrecision(5, 2);
            e.Property(x => x.Status).HasColumnType("varchar(10)").HasComputedColumnSql(
                "(CAST(CASE WHEN ConnectedDevicesCount > 35 THEN 'HighLoad' ELSE 'Normal' END AS VARCHAR(10)))", stored: true);
            e.HasOne(x => x.Block).WithMany().HasForeignKey(x => x.BlockId);
        });

        b.Entity<ProductionLine>(e =>
        {
            e.ToTable("ProductionLines");
            e.HasKey(x => x.LineId);
            e.Property(x => x.LineId).ValueGeneratedNever();
            e.Property(x => x.LineCode).HasColumnType("varchar(10)");
            e.Property(x => x.LineType).HasColumnType("varchar(12)");
            e.HasOne(x => x.Block).WithMany().HasForeignKey(x => x.BlockId);
        });

        b.Entity<FloorDevice>(e =>
        {
            e.ToTable("FloorDevices");
            e.HasKey(x => x.DeviceId);
            e.Property(x => x.AssetTag).HasColumnType("varchar(20)");
            e.Property(x => x.DeviceType).HasColumnType("varchar(15)");
            e.Property(x => x.Status).HasColumnType("varchar(15)");
            e.Property(x => x.AssignedEmployeeId).HasColumnType("varchar(10)");
            e.HasOne(x => x.AssignedEmployee).WithMany().HasForeignKey(x => x.AssignedEmployeeId);
            e.HasOne(x => x.Block).WithMany().HasForeignKey(x => x.BlockId);
            e.HasOne(x => x.Line).WithMany().HasForeignKey(x => x.LineId);
            e.HasOne(x => x.WorkCenter).WithMany().HasForeignKey(x => x.WorkCenterId);
        });

        b.Entity<WorkCenterLiveLog>(e =>
        {
            e.ToTable("WorkCenterLiveLogs");
            e.HasKey(x => x.LogId);
            e.Property(x => x.LoggedBy).HasColumnType("varchar(10)");
            e.Property(x => x.EfficiencyPct).HasPrecision(6, 2).HasComputedColumnSql(
                "(CAST(ProducedQty * 100.0 / NULLIF(TargetQty, 0) AS DECIMAL(6,2)))", stored: true);
            e.HasOne(x => x.Line).WithMany().HasForeignKey(x => x.LineId);
            e.HasOne(x => x.WorkCenter).WithMany().HasForeignKey(x => x.WorkCenterId);
        });

        b.Entity<TeamAgenda>(e =>
        {
            e.ToTable("TeamAgendas");
            e.HasKey(x => x.AgendaId);
            e.Property(x => x.Team).HasMaxLength(20);
            e.Property(x => x.Title).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(500);
            e.Property(x => x.Priority).HasColumnType("varchar(10)");
            e.Property(x => x.Status).HasColumnType("varchar(12)");
            e.Property(x => x.BlockerNote).HasMaxLength(300);
            e.Property(x => x.AssignedEmployeeId).HasColumnType("varchar(10)");
            e.HasOne(x => x.AssignedEmployee).WithMany().HasForeignKey(x => x.AssignedEmployeeId);
            e.HasOne(x => x.Block).WithMany().HasForeignKey(x => x.BlockId);
        });
    }
}
